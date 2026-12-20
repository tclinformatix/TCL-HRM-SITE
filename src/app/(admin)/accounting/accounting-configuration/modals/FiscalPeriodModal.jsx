'use client';

import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextInput,
  zodResolver,
  formatDate,
} from '@/core';
import { normalizeChoices } from '../shared/normalize';

const PERIOD_STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'LOCKED', label: 'Locked' },
];

export const createFiscalPeriodSchema = (fyList = []) =>
  z
    .object({
      fiscal_year: z.string().min(1, 'Fiscal year is required'),
      name: z
        .string()
        .trim()
        .min(1, 'Period name is required')
        .max(100, 'Name must be 100 characters or less'),
      start_date: z.string().min(1, 'Start date is required'),
      end_date: z.string().min(1, 'End date is required'),
      status: z.enum(['OPEN', 'CLOSED', 'LOCKED']).default('OPEN'),
    })
    .superRefine((data, ctx) => {
      if (data.start_date && data.end_date) {
        const start = new Date(data.start_date);
        const end = new Date(data.end_date);
        if (start >= end) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['end_date'],
            message: 'End date must be after start date',
          });
        }
        const selectedFy = fyList.find((y) => String(y.id) === String(data.fiscal_year));
        if (selectedFy) {
          const fyStart = new Date(selectedFy.start_date);
          const fyEnd = new Date(selectedFy.end_date);
          if (start < fyStart) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['start_date'],
              message: `Start date must be on or after ${formatDate(selectedFy.start_date)}`,
            });
          }
          if (end > fyEnd) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['end_date'],
              message: `End date must be on or before ${formatDate(selectedFy.end_date)}`,
            });
          }
        }
      }
    });

export const fiscalPeriodSchema = createFiscalPeriodSchema([]);

const EMPTY = {
  fiscal_year: '',
  name: '',
  start_date: '',
  end_date: '',
  status: 'OPEN',
};

const FiscalPeriodModal = ({
  show,
  mode = 'create',
  fiscalPeriod,
  fiscalYears,
  periodStatuses = null,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const statusOptions = useMemo(
    () => normalizeChoices(periodStatuses, PERIOD_STATUS_OPTIONS),
    [periodStatuses]
  );
  const fyList = useMemo(
    () =>
      Array.isArray(fiscalYears)
        ? fiscalYears
        : fiscalYears?.data ?? fiscalYears?.results ?? [],
    [fiscalYears]
  );

  const schema = useMemo(() => createFiscalPeriodSchema(fyList), [fyList]);

  const isReadOnly = mode === 'view';
  const modalTitle =
    mode === 'create'
      ? 'Add Fiscal Period'
      : mode === 'edit'
        ? 'Edit Fiscal Period'
        : 'Fiscal Period Details';

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  const { reset, watch } = form;
  const selectedFyId = watch('fiscal_year');
  const startDate = watch('start_date');
  const endDate = watch('end_date');
  const status = watch('status');

  useEffect(() => {
    if (!show) return;
    if (mode === 'create') {
      reset(EMPTY);
    } else if (fiscalPeriod) {
      reset({
        fiscal_year: fiscalPeriod.fiscal_year ? String(fiscalPeriod.fiscal_year) : '',
        name: fiscalPeriod.name || '',
        start_date: fiscalPeriod.start_date || '',
        end_date: fiscalPeriod.end_date || '',
        status: fiscalPeriod.status || 'OPEN',
      });
    }
  }, [show, mode, fiscalPeriod, reset]);

  const selectedFiscalYear = useMemo(
    () => fyList.find((y) => String(y.id) === String(selectedFyId)) || null,
    [fyList, selectedFyId]
  );

  const fyOptions = useMemo(
    () =>
      fyList.map((fy) => ({
        value: String(fy.id),
        label: `${formatDate(fy.start_date)} to ${formatDate(fy.end_date)}${
          fy.is_active ? ' (Active)' : ''
        }`,
      })),
    [fyList]
  );

  const durationText = (() => {
    if (!startDate || !endDate) return '';
    const days = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
    return days > 0 ? `${days} days` : '';
  })();

  const handleValidatedSubmit = async (values) => {
    await onSave(values, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={isReadOnly ? undefined : handleValidatedSubmit}
      showSubmit={!isReadOnly}
      cancelLabel={isReadOnly ? 'Close' : 'Cancel'}
      submitting={submitting}
      submitLabel={mode === 'create' ? 'Create Period' : 'Update Period'}
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon
            icon={
              mode === 'create'
                ? 'solar:add-circle-broken'
                : mode === 'edit'
                  ? 'solar:pen-2-broken'
                  : 'solar:eye-broken'
            }
          />
          {modalTitle}
        </span>
      }
    >
      {error && (
        <Alert variant="danger" className="py-2 mb-3">
          {error}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={12}>
          <RHFSearchableDropdown
            name="fiscal_year"
            label="Fiscal Year"
            options={fyOptions}
            placeholder="Select Fiscal Year"
            disabled={isReadOnly || mode === 'edit'}
            showIcon={false}
            required
          />
          {mode === 'edit' && (
            <small className="text-muted">Fiscal year cannot be changed after creation</small>
          )}
        </Col>
      </Row>

      {selectedFiscalYear && (
        <Alert variant="info" className="mb-3">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
          <strong>Fiscal Year Range:</strong> {formatDate(selectedFiscalYear.start_date)} to{' '}
          {formatDate(selectedFiscalYear.end_date)}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={12}>
          <RHFTextInput
            name="name"
            label="Period Name"
            placeholder="e.g., January 2025, Q1 2025, Period 01"
            disabled={isReadOnly}
            maxLength={100}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker
            name="start_date"
            label="Start Date"
            disabled={isReadOnly || status === 'LOCKED'}
            min={selectedFiscalYear?.start_date}
            max={selectedFiscalYear?.end_date}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker
            name="end_date"
            label="End Date"
            disabled={isReadOnly || status === 'LOCKED'}
            min={startDate || selectedFiscalYear?.start_date}
            max={selectedFiscalYear?.end_date}
            required
          />
        </Col>
      </Row>

      {durationText && (
        <Alert variant="info" className="mb-3">
          <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
          <strong>Duration:</strong> {durationText}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={12}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={statusOptions}
            disabled={isReadOnly}
            showIcon={false}
            required
          />
          <small className="text-muted d-block mt-1">
            <strong>Open:</strong> Period is active for transactions. <strong>Closed:</strong>{' '}
            Period is closed but can be reopened. <strong>Locked:</strong> Period is permanently
            locked.
          </small>
        </Col>
      </Row>

      {status === 'LOCKED' && (
        <Alert variant="warning">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          <strong>Warning:</strong> Locked periods cannot be edited or deleted. Use this status
          carefully.
        </Alert>
      )}

      <Alert variant="info" className="mb-0">
        <div className="d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
          <div>
            <strong>Guidelines:</strong>
            <ul className="mb-0 mt-1">
              <li>Fiscal periods must be within the fiscal year boundaries</li>
              <li>Period name should be unique within the fiscal year</li>
              <li>Periods should not overlap within the same fiscal year</li>
              <li>Typical periods: months (January 2025) or quarters (Q1 2025)</li>
              <li>LOCKED periods cannot be modified or deleted</li>
            </ul>
          </div>
        </div>
      </Alert>
    </CrudModal>
  );
};

export default FiscalPeriodModal;
