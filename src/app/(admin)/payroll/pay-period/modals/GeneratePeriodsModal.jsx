'use client';

import React, { useEffect, useRef } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFNumberInput,
  zodResolver,
} from '@/core';

import {
  GENERATE_PERIODS_DEFAULT_VALUES,
  generatePeriodsSchema,
  toGeneratePeriodsPayload,
} from '../schemas/payPeriodSchema';

const EMPTY_ARRAY = [];

export default function GeneratePeriodsModal({
  show,
  onHide,
  onSubmit,
  companies = EMPTY_ARRAY,
  companyId = '',
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(generatePeriodsSchema),
    defaultValues: GENERATE_PERIODS_DEFAULT_VALUES,
  });

  const { control, reset, getValues, setValue, getFieldState, handleSubmit } = form;

  const firstCompanyId = companies[0]?.id != null ? String(companies[0].id) : '';
  const firstCompanyIdRef = useRef(firstCompanyId);
  firstCompanyIdRef.current = firstCompanyId;

  useEffect(() => {
    if (!show) return;
    reset({
      ...GENERATE_PERIODS_DEFAULT_VALUES,
      company_id: String(companyId || firstCompanyIdRef.current || ''),
    });
  }, [show, companyId, reset]);

  useEffect(() => {
    if (!show || !firstCompanyId) return;
    if (!getValues('company_id') && !getFieldState('company_id').isDirty) {
      setValue('company_id', firstCompanyId, { shouldDirty: false });
    }
  }, [show, firstCompanyId, getValues, getFieldState, setValue]);

  const handleFormSubmit = handleSubmit((values) =>
    onSubmit?.(toGeneratePeriodsPayload(values), form)
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Generate Pay Periods"
      size="md"
      onSubmit={handleFormSubmit}
      submitLabel="Generate"
      submitting={submitting}
    >
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={12}>
            <RHFCompanyField
              control={control}
              name="company_id"
              options={companies}
              disabled
              required
            />
          </Col>
        )}

        <Col md={12}>
          <RHFDatePicker control={control} name="start_date" label="Start Date" required />
          <Form.Text className="text-muted">
            Pay periods will be generated sequentially starting from this date.
          </Form.Text>
        </Col>

        <Col md={12}>
          <RHFNumberInput
            control={control}
            name="periods_count"
            label="Periods Count"
            min={1}
            max={60}
            required
          />
          <Form.Text className="text-muted">
            Number of monthly periods to generate (e.g. 12 for a year).
          </Form.Text>
        </Col>
      </Row>
    </CrudModal>
  );
}
