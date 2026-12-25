'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  zodResolver,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';

import {
  ATTENDANCE_PAY_RULE_DEFAULT_VALUES,
  MODE_THRESHOLD,
  STATUS_UNRECORDED,
  attendancePayRuleSchema,
  toAttendancePayRulePayload,
} from '../schemas/payrollSettingsSchema';
import { withSelected } from '../hooks/useScopePickers';

const EMPTY_ARRAY = [];

/**
 * Shared Create / Edit modal for Attendance Pay Rules.
 */
export default function AttendancePayRuleFormModal({
  mode = 'create',
  show,
  onHide,
  onSubmit,
  record = null,
  companies = EMPTY_ARRAY,
  companyId = '',
  statusOptions = EMPTY_ARRAY,
  modeOptions = EMPTY_ARRAY,
  locationOptions = EMPTY_ARRAY,
  locationLoading = false,
  onLocationSearch = null,
  departmentOptions = EMPTY_ARRAY,
  departmentLoading = false,
  onDepartmentSearch = null,
  submitting = false,
}) {
  const isEdit = mode === 'edit';

  const form = useForm({
    resolver: zodResolver(attendancePayRuleSchema),
    defaultValues: ATTENDANCE_PAY_RULE_DEFAULT_VALUES,
  });

  const { control, watch, reset, getValues, setValue, getFieldState, handleSubmit } = form;

  const firstCompanyId = companies[0]?.id != null ? String(companies[0].id) : '';
  const firstCompanyIdRef = useRef(firstCompanyId);
  firstCompanyIdRef.current = firstCompanyId;

  const watchedMode = watch('mode');
  const watchedStatus = watch('status');
  const watchedPayPct = watch('pay_percentage');
  const watchedThreshold = watch('occurrence_threshold');
  const watchedPenaltyDays = watch('penalty_days');
  const watchedPenaltyPct = watch('penalty_percentage');

  const isThreshold = watchedMode === MODE_THRESHOLD;

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      reset({
        company: String(record.company || companyId || ''),
        location: record.location ? String(record.location) : '',
        department: record.department ? String(record.department) : '',
        status: record.status || '',
        mode: record.mode || 'PER_OCCURRENCE',
        pay_percentage: record.pay_percentage != null ? String(record.pay_percentage) : '100.00',
        occurrence_threshold:
          record.occurrence_threshold != null ? String(record.occurrence_threshold) : '1',
        penalty_days: record.penalty_days != null ? String(record.penalty_days) : '1.00',
        penalty_percentage:
          record.penalty_percentage != null ? String(record.penalty_percentage) : '100.00',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        is_active: Boolean(record.is_active),
      });
    } else {
      reset({
        ...ATTENDANCE_PAY_RULE_DEFAULT_VALUES,
        company: String(companyId || firstCompanyIdRef.current || ''),
      });
    }
  }, [show, isEdit, record, companyId, reset]);

  useEffect(() => {
    if (!show || isEdit || !firstCompanyId) return;
    if (!getValues('company') && !getFieldState('company').isDirty) {
      setValue('company', firstCompanyId, { shouldDirty: false });
    }
  }, [show, isEdit, firstCompanyId, getValues, getFieldState, setValue]);

  const effectiveLocationOptions = useMemo(
    () =>
      isEdit && record?.location
        ? withSelected(locationOptions, {
            value: String(record.location),
            label: record.location_name || `Location #${record.location}`,
          })
        : locationOptions,
    [isEdit, record, locationOptions]
  );

  const effectiveDepartmentOptions = useMemo(
    () =>
      isEdit && record?.department
        ? withSelected(departmentOptions, {
            value: String(record.department),
            label: record.department_name || `Department #${record.department}`,
          })
        : departmentOptions,
    [isEdit, record, departmentOptions]
  );

  const preview = useMemo(() => {
    const label = statusOptions.find((o) => o.value === watchedStatus)?.label;
    if (!label) return null;

    if (isThreshold) {
      const every = Number(watchedThreshold || 0);
      const days = Number(watchedPenaltyDays || 0);
      const rate = Number(watchedPenaltyPct || 0);
      if (!every || !days || !rate) return null;
      return `Every ${every} day(s) of ${label.toLowerCase()} deducts ${rate}% of ${days} day(s) of wage.`;
    }

    const paid = Number(watchedPayPct);
    if (Number.isNaN(paid)) return null;
    if (paid >= 100) return `${label} is paid in full — this rule costs the employee nothing.`;
    return `Each day of ${label.toLowerCase()} is paid at ${paid}% of the daily wage (${(100 - paid).toFixed(2)}% deducted).`;
  }, [
    watchedStatus,
    isThreshold,
    watchedThreshold,
    watchedPenaltyDays,
    watchedPenaltyPct,
    watchedPayPct,
    statusOptions,
  ]);

  const unrecordedDeducts = useMemo(() => {
    if (watchedStatus !== STATUS_UNRECORDED) return false;
    if (isThreshold) {
      return (
        Number(watchedThreshold || 0) > 0 &&
        Number(watchedPenaltyDays || 0) > 0 &&
        Number(watchedPenaltyPct || 0) > 0
      );
    }
    return Number(watchedPayPct) < 100;
  }, [
    watchedStatus,
    isThreshold,
    watchedThreshold,
    watchedPenaltyDays,
    watchedPenaltyPct,
    watchedPayPct,
  ]);

  const handleFormSubmit = handleSubmit((values) => {
    const payload = toAttendancePayRulePayload(values);
    if (isEdit) {
      return onSubmit?.(record?.id, payload, form);
    }
    return onSubmit?.(payload, form);
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Attendance Pay Rule' : 'Create Attendance Pay Rule'}
      size="lg"
      onSubmit={handleFormSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Rule'}
      submitting={submitting}
    >
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={12}>
            <RHFCompanyField
              control={control}
              name="company"
              options={companies}
              disabled={isEdit || Boolean(companyId)}
              required
            />
          </Col>
        )}

        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="status"
            label="Attendance Status"
            options={statusOptions}
            placeholder="Select Status"
            isClearable={false}
            required
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="mode"
            label="Rule Type"
            options={modeOptions}
            placeholder="Select Rule Type"
            isClearable={false}
            required
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="location"
            label="Location (Leave empty for all)"
            options={effectiveLocationOptions}
            loading={locationLoading}
            serverSearch={Boolean(onLocationSearch)}
            onSearchChange={onLocationSearch || undefined}
            placeholder="All Locations"
            isClearable
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="department"
            label="Department (Leave empty for all)"
            options={effectiveDepartmentOptions}
            loading={departmentLoading}
            serverSearch={Boolean(onDepartmentSearch)}
            onSearchChange={onDepartmentSearch || undefined}
            placeholder="All Departments"
            isClearable
          />
        </Col>

        {!isThreshold ? (
          <Col md={6}>
            <RHFNumberInput
              control={control}
              name="pay_percentage"
              label="Paid Percentage (%)"
              step="0.01"
              min={0}
              max={100}
              placeholder="e.g. 50.00"
              required
            />
            <Form.Text className="text-muted fs-12">
              How much of the daily wage the employee still earns. 100 costs nothing; 0 deducts the
              whole day.
            </Form.Text>
          </Col>
        ) : (
          <>
            <Col md={4}>
              <RHFNumberInput
                control={control}
                name="occurrence_threshold"
                label="Every N Days"
                step="1"
                min={1}
                placeholder="e.g. 2"
                required
              />
            </Col>
            <Col md={4}>
              <RHFNumberInput
                control={control}
                name="penalty_days"
                label="Penalty Days"
                step="0.01"
                min={0}
                placeholder="e.g. 1.00"
                required
              />
            </Col>
            <Col md={4}>
              <RHFNumberInput
                control={control}
                name="penalty_percentage"
                label="Penalty Percentage (%)"
                step="0.01"
                min={0}
                max={100}
                placeholder="e.g. 50.00"
                required
              />
            </Col>
          </>
        )}

        <Col md={6}>
          <RHFDatePicker control={control} name="effective_from" label="Effective From" required />
          <Form.Text className="text-muted fs-12">
            Matched against the pay period&apos;s start date, so closed periods keep the rule they
            were calculated with.
          </Form.Text>
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={control}
            name="effective_to"
            label="Effective To (Optional)"
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            control={control}
            name="is_active"
            id={`attendance_rule_is_active_${mode}`}
            label="Is Active"
          />
        </Col>

        {preview && (
          <Col md={12}>
            <InfoAlert className="mb-0" icon="solar:calculator-broken">
              {preview}
            </InfoAlert>
          </Col>
        )}

        {unrecordedDeducts && (
          <Col md={12}>
            <InfoAlert
              className="mb-0"
              variant="warning"
              icon="solar:danger-triangle-broken"
              alignStart
            >
              <strong>Unrecorded days have no attendance record at all</strong> — they are not days
              somebody was marked absent. Any working day the attendance sync has not covered counts
              toward this rule, and the resulting deduction depends on the configured rule type and
              values — so a pay period with no attendance imported yet can deduct significant or
              full-month salary.
            </InfoAlert>
          </Col>
        )}
      </Row>
    </CrudModal>
  );
}
