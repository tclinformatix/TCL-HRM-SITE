'use client';

import React, { useEffect, useRef } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextInput,
  zodResolver,
} from '@/core';

import {
  PAY_PERIOD_DEFAULT_VALUES,
  payPeriodSchema,
  toPayPeriodPayload,
} from '../schemas/payPeriodSchema';

const EMPTY_ARRAY = [];

/**
 * Shared Create / Edit form modal for Pay Periods.
 */
export default function PayPeriodFormModal({
  mode = 'create',
  show,
  onHide,
  onSubmit,
  record = null,
  companies = EMPTY_ARRAY,
  companyId = '',
  statusOptions = EMPTY_ARRAY,
  submitting = false,
}) {
  const isEdit = mode === 'edit';

  const form = useForm({
    resolver: zodResolver(payPeriodSchema),
    defaultValues: PAY_PERIOD_DEFAULT_VALUES,
  });

  const { control, reset, getValues, setValue, getFieldState, handleSubmit } = form;

  const firstCompanyId = companies[0]?.id != null ? String(companies[0].id) : '';
  const firstCompanyIdRef = useRef(firstCompanyId);
  firstCompanyIdRef.current = firstCompanyId;

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      reset({
        company: String(record.company || companyId || ''),
        period_name: record.period_name || '',
        start_date: record.start_date || '',
        end_date: record.end_date || '',
        payment_date: record.payment_date || '',
        status: record.status || 'OPEN',
      });
    } else {
      reset({
        ...PAY_PERIOD_DEFAULT_VALUES,
        company: String(companyId || firstCompanyIdRef.current || ''),
        status: 'OPEN',
      });
    }
  }, [show, isEdit, record, companyId, reset]);

  useEffect(() => {
    if (!show || isEdit || !firstCompanyId) return;
    if (!getValues('company') && !getFieldState('company').isDirty) {
      setValue('company', firstCompanyId, { shouldDirty: false });
    }
  }, [show, isEdit, firstCompanyId, getValues, getFieldState, setValue]);

  const handleFormSubmit = handleSubmit((values) => {
    const payload = toPayPeriodPayload(values);
    if (isEdit) {
      return onSubmit?.(record?.id, payload, form);
    }
    return onSubmit?.(payload, form);
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Pay Period' : 'Create Pay Period'}
      size="md"
      onSubmit={handleFormSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={submitting}
    >
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={12}>
            <RHFCompanyField
              control={control}
              name="company"
              options={companies}
              disabled
              required
            />
          </Col>
        )}

        <Col md={12}>
          <RHFTextInput
            control={control}
            name="period_name"
            label="Period Name"
            placeholder="e.g. January 2026"
            required
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker control={control} name="start_date" label="Start Date" required />
        </Col>

        <Col md={6}>
          <RHFDatePicker control={control} name="end_date" label="End Date" required />
        </Col>

        <Col md={6}>
          <RHFDatePicker control={control} name="payment_date" label="Payment Date" required />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="status"
            label="Status"
            options={statusOptions}
            placeholder="Select Status"
            isClearable={false}
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
