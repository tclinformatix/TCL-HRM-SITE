'use client';

import React, { useEffect, useRef } from 'react';
import { Form, Alert, Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  IconifyIcon,
  zodResolver,
  subAnchor,
} from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import { attendanceRecordApi } from '../utils/attendanceRecordApi';
import { syncBioTimeSchema, buildSyncPayload } from '../config/form.config';

const DEFAULT_VALUES = {
  startDate: '',
  endDate: '',
  locationId: '',
};

/**
 * Sync from BioTime Modal (Mode B — Zod + React Hook Form + CrudModal)
 */
export default function SyncModal({
  show,
  onHide,
  onSubmit,
  companyName = '',
  selectedCompany = '',
  submitting = false,
  guideId = 'record-attendance.sync',
}) {
  const wasOpenRef = useRef(false);

  const form = useForm({
    resolver: zodResolver(syncBioTimeSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const { watch, reset } = form;
  const watchedStartDate = watch('startDate');
  const watchedEndDate = watch('endDate');
  const watchedLocation = watch('locationId');
  const todayStr = todayDhaka();

  useEffect(() => {
    if (show && !wasOpenRef.current) {
      reset(DEFAULT_VALUES);
    }
    wasOpenRef.current = Boolean(show);
  }, [show, reset]);

  const handleFormSubmit = (values) => {
    onSubmit?.(buildSyncPayload(values), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Sync from BioTime"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitLabel="Start Sync"
      submitDisabled={!watchedStartDate || !watchedEndDate || submitting}
      submitting={submitting}
      submitIcon={<IconifyIcon icon="solar:download-broken" className="me-1" />}
      scrollable={false}
      guideId={guideId}
    >
      <div className="text-center mb-4">
        <IconifyIcon icon="solar:server-broken" className="fs-48 text-primary mb-2" />
        <h5 className="fw-bold">Sync Attendance Data</h5>
        <p className="text-muted small">
          Fetch and process raw attendance logs from BioTime integration
        </p>
      </div>

      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 p-3 bg-body-tertiary rounded-3 mb-4 border border-opacity-10">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:library-broken" className="fs-20 text-primary flex-shrink-0" />
          <span className="fw-semibold text-body fs-13">Target Company</span>
        </div>
        <span className="badge bg-soft-primary text-primary px-3 py-2 rounded fw-bold fs-12 text-wrap text-break mw-100">
          {companyName || 'Selected Company'}
        </span>
      </div>

      <Row className="g-3 mb-3">
        <Col md={6} {...subAnchor(guideId, 'field.start_date')}>
          <RHFDatePicker
            name="startDate"
            label="Start Date"
            max={watchedEndDate || todayStr}
            required
          />
        </Col>
        <Col md={6} {...subAnchor(guideId, 'field.end_date')}>
          <RHFDatePicker
            name="endDate"
            label="End Date"
            min={watchedStartDate || undefined}
            max={todayStr}
            required
          />
        </Col>
      </Row>

      <div className="mb-4" {...subAnchor(guideId, 'field.location')}>
        <RHFDropdown
          name="locationId"
          type="location"
          label="Location (Optional)"
          placeholder="All Locations"
          utilsApi={attendanceRecordApi.getUtils}
          companyId={selectedCompany}
          disabled={!selectedCompany}
          isClearable
        />
        <Form.Text className="text-muted mt-1 d-block small">
          Select a specific location to sync only its employees, or leave blank to sync all.
        </Form.Text>
      </div>

      <Alert
        variant="info"
        className="border border-info border-opacity-25 bg-info-subtle bg-opacity-10 mb-0 d-flex gap-2"
      >
        <IconifyIcon
          icon="solar:info-square-broken"
          className="text-info fs-20 flex-shrink-0 mt-0.5"
        />
        <div className="small text-body" style={{ lineHeight: '1.4' }}>
          <strong>Sync Details:</strong> This process will fetch raw attendance logs from BioTime.
          {watchedLocation
            ? ' Only employees belonging to the selected location will be synced.'
            : ' All company employees will be updated.'}
        </div>
      </Alert>
    </CrudModal>
  );
}
