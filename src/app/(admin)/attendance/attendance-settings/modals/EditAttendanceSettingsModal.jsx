'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Tabs, Tab } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import CrudModal from '@/components/crud/CrudModal';
import {
  RHFCompanyFilter,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFCheckboxGroup,
  RHFSwitch,
} from '@/components/form/rhf';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

import { editAttendanceSettingsSchema } from '../schemas/attendanceSettingsSchema';
import { attendanceSettingsApi } from '../utils/attendanceSettingsApi';

export default function EditAttendanceSettingsModal({
  show,
  onHide,
  record = null,
  companies = [],
  choices = {},
  onSuccess,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [submitting, setSubmitting] = useState(false);

  const trackingMethods = choices.tracking_methods || {};
  const dayChoices = choices.day_choices || {};

  const normalizeWeekStart = (val, choicesList = {}) => {
    if (val === undefined || val === null) return 'monday';
    if (typeof val === 'number') {
      const days = Object.keys(choicesList);
      return days[val] || 'monday';
    }
    return String(val).toLowerCase();
  };

  const form = useForm({
    resolver: zodResolver(editAttendanceSettingsSchema),
    defaultValues: {
      company: '',
      tracking_methods: [],
      working_days: [],
      standard_work_hours: 8,
      overtime_enabled: true,
      geolocation_required: false,
      strict_attendance: false,
      auto_lock_enabled: true,
      lock_day_of_month: 5,
      week_start_date: 'monday',
    },
  });

  const { control, handleSubmit, reset, watch, setError, formState: { errors } } = form;
  const autoLockEnabled = watch('auto_lock_enabled');

  useEffect(() => {
    if (show && record) {
      reset({
        company: record.company ? String(record.company) : '',
        tracking_methods: (record.tracking_methods || []).map((tm) => tm.toLowerCase()),
        working_days: (record.working_days || []).map((day) => day.toLowerCase()),
        standard_work_hours: record.standard_work_hours ? parseFloat(record.standard_work_hours) : 8,
        overtime_enabled: Boolean(record.overtime_enabled),
        geolocation_required: Boolean(record.geolocation_required),
        strict_attendance: Boolean(record.strict_attendance),
        auto_lock_enabled: Boolean(record.auto_lock_enabled),
        lock_day_of_month: record.lock_day_of_month ?? 5,
        week_start_date: normalizeWeekStart(record.week_start_date, dayChoices),
      });
      setActiveTab('general');
    }
  }, [show, record, choices, reset]);

  const onSubmit = async (values) => {
    if (!record?.id) return;
    setSubmitting(true);
    try {
      const daysList = Object.keys(dayChoices);
      const weekStartIndex = daysList.indexOf(values.week_start_date);
      const payload = {
        ...values,
        week_start_date: weekStartIndex !== -1 ? weekStartIndex : 0,
      };

      await attendanceSettingsApi.update(record.id, payload);
      showToast('Attendance settings updated successfully.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      applyServerErrors(err, setError, 'Failed to update attendance settings.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Attendance Settings"
      form={form}
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Update Settings"
      size="lg"
    >
      <RHFCompanyFilter
        options={companies}
        disabled={true}
        valueKey="id"
        labelKey={(c) => c.name || c.company_name}
      />

      <div className="attendance-modal-tabs">
        <Tabs
          activeKey={activeTab}
          onSelect={(k) => setActiveTab(k || 'general')}
          className="mb-2"
        >
          <Tab eventKey="general" title="General Settings">
            <Row className="g-3">
            <Col md={6}>
              <RHFNumberInput
                name="standard_work_hours"
                control={control}
                label="Standard Work Hours"
                required
                min={1}
                max={24}
                step={0.5}
              />
            </Col>

            <Col md={6}>
              <RHFSearchableDropdown
                name="week_start_date"
                control={control}
                label="Week Start Day"
                required
                compact
                isClearable={false}
                showIcon={false}
                options={Object.entries(dayChoices).map(([key, val]) => ({
                  value: key,
                  label: val,
                }))}
              />
            </Col>
          </Row>
        </Tab>

        <Tab eventKey="days-methods" title="Working Days & Tracking">
          <Row className="g-3">
            <Col md={6}>
              <RHFCheckboxGroup
                name="working_days"
                control={control}
                label="Working Days"
                required
                options={Object.entries(dayChoices).map(([key, val]) => ({
                  value: key,
                  label: val,
                }))}
                maxHeight="250px"
              />
            </Col>

            <Col md={6}>
              <RHFCheckboxGroup
                name="tracking_methods"
                control={control}
                label="Tracking Methods"
                required
                options={Object.entries(trackingMethods).map(([key, val]) => ({
                  value: key,
                  label: val,
                }))}
                maxHeight="250px"
              />
            </Col>
          </Row>
        </Tab>

        <Tab eventKey="rules" title="Validation & Locking">
          <Row className="g-3">
            <Col md={6}>
              <RHFSwitch
                name="overtime_enabled"
                control={control}
                label="Overtime Enabled"
                className="mb-3"
              />
              <RHFSwitch
                name="auto_lock_enabled"
                control={control}
                label="Auto Lock Enabled"
                className="mb-3"
              />
              {autoLockEnabled && (
                <div className="mb-3">
                  <RHFNumberInput
                    name="lock_day_of_month"
                    control={control}
                    label="Lock Day of Month"
                    required
                    min={1}
                    max={31}
                    step={1}
                  />
                </div>
              )}
            </Col>

            <Col md={6}>
              <RHFSwitch
                name="strict_attendance"
                control={control}
                label="Strict Attendance"
                className="mb-3"
              />
              <RHFSwitch
                name="geolocation_required"
                control={control}
                label="Geolocation Required"
                className="mb-3"
              />
            </Col>
          </Row>
        </Tab>
      </Tabs>
      <style dangerouslySetInnerHTML={{
        __html: `
        .attendance-modal-tabs .tab-content {
          padding: 0 !important;
          margin: 0 !important;
        }
        .attendance-modal-tabs .tab-pane {
          padding: 0 !important;
          margin: 0 !important;
        }
      `
      }} />
      </div>
    </CrudModal>
  );
}
