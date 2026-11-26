'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Row, Col, Alert, Spinner } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTimePicker,
  RHFTextarea,
  zodResolver,
  formatDate,
  guideAnchor,
} from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import { myRegularizationRequestApi } from '../utils/myRegularizationRequestApi';
import {
  createRegularizationRequestSchema,
  buildCreateRegularizationPayload,
  extractTimeValue,
} from '../config/form.config';

const EXCLUDED_SELF_SERVICE_STATUSES = ['on_leave', 'half_day'];

/**
 * CreateMyRegularizationRequestModal
 * Built with @/core CrudModal + RHF suite and autonomous RHFCompanyField.
 * Supports optional `preselectedDate` seeding from MyWorkspaceTab calendar.
 */
export default function CreateMyRegularizationRequestModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  companies,
  preselectedCompany = '',
  preselectedDate = '',
  guideId = 'attendance-regularization-request.create',
}) {
  const todayStr = todayDhaka();
  const wasOpenRef = useRef(false);

  const form = useForm({
    resolver: zodResolver(createRegularizationRequestSchema),
    defaultValues: {
      company: preselectedCompany ? String(preselectedCompany) : '',
      date: preselectedDate || '',
      requested_status: '',
      leave_type: '',
      check_in_time: '09:00',
      check_out_time: '18:00',
      reason: '',
    },
  });

  const { reset, setValue, clearErrors, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedDate = useWatch({ control, name: 'date' });
  const watchedStatus = useWatch({ control, name: 'requested_status' });

  const [attendanceRecord, setAttendanceRecord] = useState(null);
  const [fetchingAttendance, setFetchingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState('');

  // Cached static attendance choices (excluding on_leave & half_day for self-service)
  const { data: staticUtils } = useQuery({
    queryKey: ['utils', 'my-regularization-request', 'static'],
    queryFn: () => myRegularizationRequestApi.getUtils({ static: 'true' }),
    enabled: Boolean(show),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const attendanceChoices = useMemo(() => {
    const raw = staticUtils?.attendance_choices || [];
    return raw.filter((choice) => !EXCLUDED_SELF_SERVICE_STATUSES.includes(choice.value));
  }, [staticUtils]);

  // Reset form state only on closed -> open transition
  useEffect(() => {
    if (show && !wasOpenRef.current) {
      reset({
        company: preselectedCompany ? String(preselectedCompany) : '',
        date: preselectedDate || '',
        requested_status: '',
        leave_type: '',
        check_in_time: '09:00',
        check_out_time: '18:00',
        reason: '',
      });
      setAttendanceRecord(null);
      setAttendanceError('');
      setFetchingAttendance(false);
    }
    wasOpenRef.current = Boolean(show);
  }, [show, preselectedCompany, preselectedDate, reset]);

  // Fetch attendance record for selected company + date
  useEffect(() => {
    if (!show || !watchedCompany || !watchedDate) {
      setAttendanceRecord(null);
      setAttendanceError('');
      setFetchingAttendance(false);
      return;
    }

    let cancelled = false;
    setFetchingAttendance(true);
    setAttendanceError('');
    setAttendanceRecord(null);

    myRegularizationRequestApi
      .fetchAttendance(watchedCompany, watchedDate)
      .then((record) => {
        if (cancelled) return;
        setAttendanceRecord(record);
        // Leave requested_status blank so the user explicitly chooses the target status
        setValue('check_in_time', extractTimeValue(record?.check_in_time, '09:00'));
        setValue('check_out_time', extractTimeValue(record?.check_out_time, '18:00'));
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err?.response?.data?.detail ||
          err?.response?.data?.error ||
          err?.detail ||
          err?.message ||
          'No attendance record found for the selected date.';
        setAttendanceError(msg);
      })
      .finally(() => {
        if (!cancelled) setFetchingAttendance(false);
      });

    return () => {
      cancelled = true;
    };
  }, [show, watchedCompany, watchedDate, setValue]);

  const handleStatusChange = (val) => {
    clearErrors(['check_in_time', 'check_out_time', 'leave_type']);
    if (val === 'on_leave') {
      setValue('check_in_time', '');
      setValue('check_out_time', '');
    } else {
      setValue('leave_type', '');
    }
  };

  const handleFormSubmit = (values) => {
    if (!attendanceRecord) return;
    onSubmit?.(buildCreateRegularizationPayload(values, attendanceRecord.id), form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title="New Regularization Request"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Submit Request"
      submitDisabled={!attendanceRecord || fetchingAttendance}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          col={6}
          companies={Array.isArray(companies) && companies.length > 0 ? companies : undefined}
          utilsApi={myRegularizationRequestApi.getUtils}
          required
        />

        <Col md={6} {...guideAnchor('attendance-regularization-request.create.field.date')}>
          <RHFDatePicker
            name="date"
            label="Date"
            max={todayStr}
            required
          />
        </Col>

        {fetchingAttendance && (
          <Col md={12} className="text-center py-2">
            <Spinner animation="border" size="sm" variant="primary" />
            <span className="ms-2 text-muted fs-13">Fetching attendance record...</span>
          </Col>
        )}

        {attendanceError && (
          <Col md={12}>
            <Alert variant="danger" className="mb-0 fs-13 py-2 border-0">
              {attendanceError}
            </Alert>
          </Col>
        )}

        {attendanceRecord && (
          <Col md={12}>
            <Alert variant="info" className="mb-0 fs-13 py-2 border-0">
              <strong>Current Attendance:</strong> {attendanceRecord.employee_name} (
              {attendanceRecord.employee})
              <br />
              <strong>Status:</strong>{' '}
              <span className="text-capitalize">{attendanceRecord.status || '—'}</span> |{' '}
              <strong>Check-in:</strong>{' '}
              {attendanceRecord.check_in_time
                ? formatDate(attendanceRecord.check_in_time, '—', true)
                : '—'}{' '}
              | <strong>Check-out:</strong>{' '}
              {attendanceRecord.check_out_time
                ? formatDate(attendanceRecord.check_out_time, '—', true)
                : '—'}
            </Alert>
          </Col>
        )}

        {attendanceRecord && (
          <>
            <Col
              md={6}
              {...guideAnchor('attendance-regularization-request.create.field.requested_status')}
            >
              <RHFDropdown
                name="requested_status"
                type="requested_status"
                label="Requested Status"
                placeholder="Select Status"
                options={attendanceChoices}
                onValueChange={handleStatusChange}
                isClearable={false}
                required
              />
            </Col>

            {watchedStatus === 'on_leave' ? (
              <Col
                md={6}
                {...guideAnchor('attendance-regularization-request.create.field.leave_type')}
              >
                <RHFDropdown
                  name="leave_type"
                  type="leave_policy"
                  label="Leave Type"
                  placeholder="Select Leave Type"
                  companyId={watchedCompany}
                  utilsApi={myRegularizationRequestApi.getUtils}
                  isClearable={false}
                  required
                />
              </Col>
            ) : (
              <>
                <Col
                  md={3}
                  {...guideAnchor('attendance-regularization-request.create.field.check_in_time')}
                >
                  <RHFTimePicker
                    name="check_in_time"
                    label="Requested Check-in Time"
                    className="mb-0"
                  />
                </Col>
                <Col
                  md={3}
                  {...guideAnchor('attendance-regularization-request.create.field.check_out_time')}
                >
                  <RHFTimePicker
                    name="check_out_time"
                    label="Requested Check-out Time"
                    className="mb-0"
                  />
                </Col>
              </>
            )}

            <Col md={12} {...guideAnchor('attendance-regularization-request.create.field.reason')}>
              <RHFTextarea
                name="reason"
                label="Reason"
                rows={3}
                placeholder="Enter reason for regularization"
                required
              />
            </Col>
          </>
        )}
      </Row>
    </CrudModal>
  );
}
