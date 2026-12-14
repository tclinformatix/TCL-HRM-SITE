'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFSwitch,
  zodResolver,
} from '@/core';

export const fiscalYearSchema = z
  .object({
    company: z.string().min(1, 'Company is required'),
    start_date: z.string().min(1, 'Start date is required'),
    end_date: z.string().min(1, 'End date is required'),
    is_active: z.boolean().default(false),
    is_closed: z.boolean().default(false),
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
      } else {
        const durationDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
        if (durationDays < 28) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['end_date'],
            message: 'Fiscal year must be at least 28 days',
          });
        } else if (durationDays > 400) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['end_date'],
            message: 'Fiscal year cannot exceed 400 days',
          });
        }
      }
    }
    if (data.is_closed && data.is_active) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['is_active'],
        message: 'A closed fiscal year cannot be active',
      });
    }
  });

const FiscalYearModal = ({
  show,
  mode = 'create',
  fiscalYear,
  companyId,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const isReadOnly = mode === 'view';
  const modalTitle =
    mode === 'create'
      ? 'Add Fiscal Year'
      : mode === 'edit'
        ? 'Edit Fiscal Year'
        : 'Fiscal Year Details';

  const form = useForm({
    resolver: zodResolver(fiscalYearSchema),
    defaultValues: {
      company: companyId ? String(companyId) : '',
      start_date: '',
      end_date: '',
      is_active: false,
      is_closed: false,
    },
  });

  const { reset, watch } = form;
  const startDate = watch('start_date');
  const endDate = watch('end_date');
  const isClosed = watch('is_closed');

  useEffect(() => {
    if (!show) return;
    if (mode === 'create') {
      reset({
        company: companyId ? String(companyId) : '',
        start_date: '',
        end_date: '',
        is_active: false,
        is_closed: false,
      });
    } else if (fiscalYear) {
      reset({
        company: fiscalYear.company ? String(fiscalYear.company) : String(companyId || ''),
        start_date: fiscalYear.start_date || '',
        end_date: fiscalYear.end_date || '',
        is_active: Boolean(fiscalYear.is_active),
        is_closed: Boolean(fiscalYear.is_closed),
      });
    }
  }, [show, mode, fiscalYear, companyId, reset]);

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
      submitLabel={mode === 'create' ? 'Create Fiscal Year' : 'Update Fiscal Year'}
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
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {error}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={6}>
          <RHFDatePicker
            name="start_date"
            label="Start Date"
            disabled={isReadOnly || isClosed}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker
            name="end_date"
            label="End Date"
            min={startDate || undefined}
            disabled={isReadOnly || isClosed}
            required
          />
        </Col>
      </Row>

      {durationText && (
        <Alert variant="info" className="mb-3">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
          <strong>Duration:</strong> {durationText}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={6}>
          <RHFSwitch
            name="is_active"
            label="Active Fiscal Year"
            description="Only one fiscal year can be active per company"
            disabled={isReadOnly || isClosed}
          />
        </Col>
        <Col md={6}>
          <RHFSwitch
            name="is_closed"
            label="Closed Fiscal Year"
            description="Closed fiscal years cannot be modified"
            disabled={isReadOnly}
          />
        </Col>
      </Row>

      {isClosed && mode === 'edit' && (
        <Alert variant="warning">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          <strong>Warning:</strong> This fiscal year is closed. Dates cannot be modified.
        </Alert>
      )}

      <Alert variant="info" className="mb-0">
        <div className="d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
          <div>
            <strong>Guidelines:</strong>
            <ul className="mb-0 mt-1">
              <li>Fiscal years should not overlap within the same company</li>
              <li>Only one fiscal year can be active at a time per company</li>
              <li>A typical fiscal year is 365 days (12 months)</li>
              <li>Closed fiscal years cannot be edited or deleted</li>
              <li>Active fiscal years cannot be deleted</li>
            </ul>
          </div>
        </div>
      </Alert>
    </CrudModal>
  );
};

export default FiscalYearModal;
