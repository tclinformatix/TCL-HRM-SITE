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

import { attendanceSettingsSchema } from '../schemas/attendanceSettingsSchema';
import { attendanceSettingsApi } from '../utils/attendanceSettingsApi';

export default function CreateAttendanceSettingsModal({
  show,
  onHide,
  companies = [],
  preselectedCompany = '',
  choices = {},
  onSuccess,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [submitting, setSubmitting] = useState(false);

  const trackingMethods = choices.tracking_methods || {};
  const dayChoices = choices.day_choices || {};

  const form = useForm({
    resolver: zodResolver(attendanceSettingsSchema),
    defaultValues: {
      company: preselectedCompany
        ? String(preselectedCompany)
        : companies.length === 1
          ? String(companies[0]?.id)
          : '',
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

  const { control, handleSubmit, reset, watch, setValue, setError, formState: { errors } } = form;
  const autoLockEnabled = watch('auto_lock_enabled');

  useEffect(() => {
    if (show) {
      const resolvedCompany = preselectedCompany
        ? String(preselectedCompany)
        : companies.length === 1
          ? String(companies[0]?.id)
          : '';

      reset({
        company: resolvedCompany,
        tracking_methods: [],
        working_days: [],
        standard_work_hours: 8,
        overtime_enabled: true,
        geolocation_required: false,
        strict_attendance: false,
        auto_lock_enabled: true,
        lock_day_of_month: 5,
        week_start_date: 'monday',
      });
      setActiveTab('general');
    }
  }, [show, preselectedCompany, companies, reset]);

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const daysList = Object.keys(dayChoices);
      const weekStartIndex = daysList.indexOf(values.week_start_date);
      const payload = {
        ...values,
        week_start_date: weekStartIndex !== -1 ? weekStartIndex : 0,
      };

      await attendanceSettingsApi.create(payload);
      showToast('Attendance settings initialized successfully.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      applyServerErrors(err, setError, 'Failed to initialize attendance settings.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Attendance Settings"
      form={form}
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Create Settings"
      size="lg"
    >
      <RHFCompanyFilter
        options={companies}
        disabled={Boolean(preselectedCompany)}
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
