'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Row, Col, Tabs, Tab } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFCheckboxGroup,
  RHFSwitch,
  zodResolver,
  applyServerErrors,
  showToast,
  guideAnchor,
} from '@/core';
import PunchWindowFields, {
  DEFAULT_PUNCH_WINDOW,
  punchWindowFromRecord,
} from '../components/PunchWindowFields';
import { editAttendanceSettingsSchema } from '../schemas/attendanceSettingsSchema';
import { attendanceSettingsApi } from '../utils/attendanceSettingsApi';

const FIELD_TAB_MAP = {
  standard_work_hours: 'general',
  week_start_date: 'general',
  working_days: 'days-methods',
  tracking_methods: 'days-methods',
  overtime_enabled: 'rules',
  auto_lock_enabled: 'rules',
  lock_day_of_month: 'rules',
  strict_attendance: 'rules',
  geolocation_required: 'rules',
  punch_before_shift_minutes: 'punch-window',
  punch_after_shift_minutes: 'punch-window',
  day_start_time: 'punch-window',
};

const normalizeWeekStart = (val, choicesList = {}) => {
  if (val === undefined || val === null) return 'monday';
  if (typeof val === 'number') {
    const days = Object.keys(choicesList);
    return days[val] || 'monday';
  }
  return String(val).toLowerCase();
};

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

  const dayOptions = useMemo(
    () => Object.entries(dayChoices).map(([key, val]) => ({ value: key, label: val })),
    [dayChoices]
  );

  const trackingOptions = useMemo(
    () => Object.entries(trackingMethods).map(([key, val]) => ({ value: key, label: val })),
    [trackingMethods]
  );

  const resolvedCompanyName = useMemo(() => {
    if (record?.company_name) return record.company_name;
    const match = companies.find((c) => String(c.id) === String(record?.company));
    return match?.name || match?.company_name || '';
  }, [companies, record]);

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
      ...DEFAULT_PUNCH_WINDOW,
    },
  });

  const {
    control,
    reset,
    watch,
    setError,
    formState: { errors, submitCount },
  } = form;
  const autoLockEnabled = watch('auto_lock_enabled');

  // Hydrate ONLY on open transition or record change (prevents parent re-renders from wiping unsaved edits)
  const wasOpenRef = useRef(false);
  const lastRecordIdRef = useRef(null);

  useEffect(() => {
    const recordId = record?.id ?? null;
    if (show && record && (!wasOpenRef.current || lastRecordIdRef.current !== recordId)) {
      reset({
        company: record.company ? String(record.company) : '',
        tracking_methods: (record.tracking_methods || []).map((tm) => tm.toLowerCase()),
        working_days: (record.working_days || []).map((day) => day.toLowerCase()),
        standard_work_hours: record.standard_work_hours
          ? parseFloat(record.standard_work_hours)
          : 8,
        overtime_enabled: Boolean(record.overtime_enabled),
        geolocation_required: Boolean(record.geolocation_required),
        strict_attendance: Boolean(record.strict_attendance),
        auto_lock_enabled: Boolean(record.auto_lock_enabled),
        lock_day_of_month: record.lock_day_of_month ?? 5,
        week_start_date: normalizeWeekStart(record.week_start_date, dayChoices),
        ...punchWindowFromRecord(record),
      });
      setActiveTab('general');
      lastRecordIdRef.current = recordId;
    }
    wasOpenRef.current = show;
  }, [show, record, dayChoices, reset]);

  // Switch to the first tab containing validation errors on submit
  useEffect(() => {
    if (submitCount === 0) return;
    const errorKeys = Object.keys(errors || {});
    if (errorKeys.length === 0) return;

    const currentTabHasError = errorKeys.some((key) => FIELD_TAB_MAP[key] === activeTab);
    if (!currentTabHasError) {
      const firstTabWithError = errorKeys.map((key) => FIELD_TAB_MAP[key]).find(Boolean);
      if (firstTabWithError) {
        setActiveTab(firstTabWithError);
      }
    }
  }, [submitCount, errors, activeTab]);

  const hasTabError = (tabKey) =>
    Object.keys(errors || {}).some((key) => FIELD_TAB_MAP[key] === tabKey);

  const renderTabTitle = (label, tabKey, anchorId) => (
    <span {...guideAnchor(anchorId)} className="d-inline-flex align-items-center gap-1">
      {label}
      {hasTabError(tabKey) && (
        <span
          className="d-inline-block rounded-circle bg-danger"
          style={{ width: 6, height: 6 }}
          aria-label="Has validation errors"
        />
      )}
    </span>
  );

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
      if (!payload.company) {
        delete payload.company;
      }

      await attendanceSettingsApi.update(record.id, payload);
      showToast('Attendance settings updated successfully.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      const mapped = applyServerErrors(err, setError);
      if (!mapped) {
        showToast(err?.message || 'Failed to update attendance settings.', 'danger');
      } else {
        const errPayload = err?.data || err?.response?.data || err?.errors || {};
        const firstTab = Object.keys(errPayload).map((k) => FIELD_TAB_MAP[k]).find(Boolean);
        if (firstTab) setActiveTab(firstTab);
        showToast('Please review the highlighted fields.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      guideId="attendance-settings.edit"
      show={show}
      onHide={onHide}
      title="Edit Attendance Settings"
      form={form}
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Update Settings"
      size="lg"
    >
      <Row className="mb-3">
        <RHFCompanyField
          name="company"
          isEdit={true}
          record={record}
          companies={companies}
          companyName={resolvedCompanyName}
          utilsApi={attendanceSettingsApi.getUtils}
          col={12}
          guideId="attendance-settings.edit.field.company"
        />
      </Row>

      <div className="attendance-modal-tabs">
        <Tabs
          activeKey={activeTab}
          onSelect={(k) => setActiveTab(k || 'general')}
          className="mb-3"
        >
          <Tab
            eventKey="general"
            title={renderTabTitle('General Settings', 'general', 'attendance-settings.edit.tab.general')}
          >
            <Row className="g-3">
              <Col md={6} {...guideAnchor('attendance-settings.edit.field.standard_work_hours')}>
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

              <Col md={6} {...guideAnchor('attendance-settings.edit.field.week_start_date')}>
                <RHFSearchableDropdown
                  name="week_start_date"
                  control={control}
                  label="Week Start Day"
                  required
                  compact
                  isClearable={false}
                  showIcon={false}
                  options={dayOptions}
                />
              </Col>
            </Row>
          </Tab>

          <Tab
            eventKey="days-methods"
            title={renderTabTitle(
              'Working Days & Tracking',
              'days-methods',
              'attendance-settings.edit.tab.days-methods'
            )}
          >
            <Row className="g-3">
              <Col md={6} {...guideAnchor('attendance-settings.edit.field.working_days')}>
                <RHFCheckboxGroup
                  name="working_days"
                  control={control}
                  label="Working Days"
                  required
                  options={dayOptions}
                  maxHeight="250px"
                />
              </Col>

              <Col md={6} {...guideAnchor('attendance-settings.edit.field.tracking_methods')}>
                <RHFCheckboxGroup
                  name="tracking_methods"
                  control={control}
                  label="Tracking Methods"
                  required
                  options={trackingOptions}
                  maxHeight="250px"
                />
              </Col>
            </Row>
          </Tab>

          <Tab
            eventKey="rules"
            title={renderTabTitle('Validation & Locking', 'rules', 'attendance-settings.edit.tab.rules')}
          >
            <Row className="g-3">
              <Col md={6}>
                <div {...guideAnchor('attendance-settings.edit.field.overtime_enabled')}>
                  <RHFSwitch
                    name="overtime_enabled"
                    control={control}
                    label="Overtime Enabled"
                    className="mb-3"
                  />
                </div>
                <div {...guideAnchor('attendance-settings.edit.field.auto_lock_enabled')}>
                  <RHFSwitch
                    name="auto_lock_enabled"
                    control={control}
                    label="Auto Lock Enabled"
                    className="mb-3"
                  />
                </div>
                {autoLockEnabled && (
                  <div className="mb-3" {...guideAnchor('attendance-settings.edit.field.lock_day_of_month')}>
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
                <div {...guideAnchor('attendance-settings.edit.field.strict_attendance')}>
                  <RHFSwitch
                    name="strict_attendance"
                    control={control}
                    label="Strict Attendance"
                    className="mb-3"
                  />
                </div>
                <div {...guideAnchor('attendance-settings.edit.field.geolocation_required')}>
                  <RHFSwitch
                    name="geolocation_required"
                    control={control}
                    label="Geolocation Required"
                    className="mb-3"
                  />
                </div>
              </Col>
            </Row>
          </Tab>

          <Tab
            eventKey="punch-window"
            title={renderTabTitle(
              'Punch Window',
              'punch-window',
              'attendance-settings.edit.tab.punch-window'
            )}
          >
            <PunchWindowFields
              idPrefix="edit"
              guideId="attendance-settings.edit"
            />
          </Tab>
        </Tabs>
      </div>
    </CrudModal>
  );
}
