'use client';

import React, { useEffect, useRef } from 'react';
import { Alert, Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDatePicker,
  AppBadge,
  IconifyIcon,
  zodResolver,
  subAnchor,
} from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import { lockAttendanceSchema, buildLockPayload } from '../config/form.config';

/**
 * Lock / Unlock Attendance Period Modal (Mode B — Zod + React Hook Form + CrudModal)
 */
export default function LockModal({
  show,
  onHide,
  onSubmit,
  lockAction = 'lock',
  companyName = '',
  preselectedStartDate = '',
  preselectedEndDate = '',
  submitting = false,
  guideId = 'record-attendance.lock',
}) {
  const isLock = lockAction === 'lock';
  const todayStr = todayDhaka();
  const wasOpenRef = useRef(false);

  const form = useForm({
    resolver: zodResolver(lockAttendanceSchema),
    defaultValues: {
      startDate: preselectedStartDate || '',
      endDate: preselectedEndDate || '',
      action: lockAction,
    },
  });

  const { watch, reset } = form;
  const watchedStartDate = watch('startDate');
  const watchedEndDate = watch('endDate');

  useEffect(() => {
    if (show && !wasOpenRef.current) {
      reset({
        startDate: preselectedStartDate || '',
        endDate: preselectedEndDate || '',
        action: lockAction,
      });
    }
    wasOpenRef.current = Boolean(show);
  }, [show, preselectedStartDate, preselectedEndDate, lockAction, reset]);

  const handleFormSubmit = (values) => {
    onSubmit?.(buildLockPayload(values, lockAction), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`${isLock ? 'Lock' : 'Unlock'} Attendance Records`}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitLabel={isLock ? 'Lock Records' : 'Unlock Records'}
      submitVariant={isLock ? 'danger' : 'warning'}
      submitDisabled={!watchedStartDate || !watchedEndDate || submitting}
      submitting={submitting}
      submitIcon={
        <IconifyIcon
          icon={isLock ? 'solar:lock-broken' : 'solar:lock-unlocked-broken'}
          className="me-1"
        />
      }
      scrollable={false}
      guideId={guideId}
    >
      <div className="text-center mb-4">
        <IconifyIcon
          icon={isLock ? 'solar:shield-check-broken' : 'solar:shield-warning-broken'}
          className={`fs-48 mb-3 ${isLock ? 'text-danger' : 'text-warning'}`}
        />
        <h5>{isLock ? 'Lock' : 'Unlock'} Attendance for Period</h5>
        <p className="text-muted mb-3">
          {isLock
            ? 'This will prevent any modifications to attendance records for the selected period.'
            : 'This will allow modifications to attendance records for the selected period.'}
        </p>
      </div>

      <div className="bg-body-tertiary rounded p-3 mb-3">
        <Row className="text-start g-3">
          <Col xs={12}>
            <strong>Company:</strong> {companyName || 'Selected Company'}
          </Col>

          <Col xs={12} {...subAnchor(guideId, 'field.start_date')}>
            <RHFDatePicker
              name="startDate"
              label="Start Date"
              max={watchedEndDate || todayStr}
              required
            />
          </Col>

          <Col xs={12} {...subAnchor(guideId, 'field.end_date')}>
            <RHFDatePicker
              name="endDate"
              label="End Date"
              min={watchedStartDate || undefined}
              max={todayStr}
              required
            />
          </Col>

          <Col xs={12} className="d-flex align-items-center gap-2">
            <strong>Action:</strong>
            <AppBadge variant={isLock ? 'danger' : 'warning'} size="sm">
              {isLock ? 'LOCK' : 'UNLOCK'}
            </AppBadge>
          </Col>
        </Row>
      </div>

      <Alert variant={isLock ? 'danger' : 'warning'} className="mb-0">
        <small>
          <strong>Warning:</strong>{' '}
          {isLock
            ? 'Once locked, attendance records cannot be modified until unlocked. Only users with proper permissions can unlock the records.'
            : 'Unlocking will allow modifications to attendance records. Please ensure you want to proceed.'}
        </small>
      </Alert>
    </CrudModal>
  );
}
