'use client';

import React, { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  formatDateText,
  zodResolver,
} from '@/core';

const buildEditSchema = (effectivePayPeriod) =>
  z
    .object({
      date: z
        .string()
        .trim()
        .min(1, 'Date is required.'),
      amount: z
        .union([z.string(), z.number()])
        .transform((v) => String(v ?? '').trim())
        .refine(
          (v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0,
          'Please enter a valid amount greater than 0.'
        ),
    })
    .superRefine((data, ctx) => {
      if (effectivePayPeriod?.start_date && data.date < effectivePayPeriod.start_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['date'],
          message: `Date cannot be before ${formatDateText(effectivePayPeriod.start_date)}.`,
        });
      }
      if (effectivePayPeriod?.end_date && data.date > effectivePayPeriod.end_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['date'],
          message: `Date cannot be after ${formatDateText(effectivePayPeriod.end_date)}.`,
        });
      }
    });

const EditMessFoodingDebitedModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  parentRecord = null,
  headerRecord = null,
  payPeriod = null,
  submitting = false,
}) => {
  const activeHeader = parentRecord || headerRecord || null;
  const employeeInfo = record?.employee_information || {};
  const headerInfo = record?.mess_fooding_header_information || {};

  const locationName =
    activeHeader?.mess_fooding_information?.location_name ||
    headerInfo.mess_fooding_location ||
    record?.mess_fooding_location ||
    record?.location_name ||
    '—';

  const payPeriodName =
    activeHeader?.pay_period_information?.period_name ||
    payPeriod?.period_name ||
    headerInfo.pay_period_name ||
    record?.pay_period_name ||
    '—';

  const headerStatus =
    activeHeader?.status ||
    headerInfo.status ||
    record?.header_status ||
    '—';

  const effectivePayPeriod =
    payPeriod ||
    activeHeader?.pay_period_information ||
    record?.pay_period_information ||
    record?.pay_period;

  const schema = useMemo(() => buildEditSchema(effectivePayPeriod), [effectivePayPeriod]);

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      date: '',
      amount: '',
    },
  });

  const { control, reset } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        date: record.date || '',
        amount:
          record.amount !== null && record.amount !== undefined && record.amount !== ''
            ? String(record.amount)
            : '',
      });
    }
  }, [show, record, reset]);

  const handleFormSubmit = (values) => {
    onSubmit({
      date: values.date,
      amount: String(values.amount).trim(),
    });
  };

  const employeeIdText = employeeInfo.employee_id || record?.employee_id_display;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Collection Record"
      size="lg"
      form={form}
      submitLabel="Update Record"
      submitIcon="solar:check-circle-broken"
      submitting={submitting}
      onSubmit={handleFormSubmit}
    >
      <div>
        <div className="bg-body-tertiary p-3 rounded mb-3 border">
          <Row className="g-2 text-muted fs-13">
            <Col sm={6}>
              <span className="fw-semibold text-body">Employee:</span>{' '}
              {employeeInfo.employee_full_name || record?.employee_name || '—'}
              {employeeIdText && ` (${employeeIdText})`}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Location:</span> {locationName}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Pay Period:</span> {payPeriodName}
            </Col>
            <Col sm={6}>
              <span className="fw-semibold text-body">Header Status:</span> {headerStatus}
            </Col>
          </Row>
        </div>

        <Row className="g-3">
          <Col md={6}>
            <RHFDatePicker
              control={control}
              name="date"
              label="Date"
              min={effectivePayPeriod?.start_date || ''}
              max={effectivePayPeriod?.end_date || ''}
              required
            />
          </Col>

          <Col md={6}>
            <RHFNumberInput
              id="editCollectionAmount"
              control={control}
              name="amount"
              label="Amount (৳)"
              step="0.01"
              min={0.01}
              placeholder="0.00"
              required
            />
          </Col>
        </Row>
      </div>
    </CrudModal>
  );
};

export default EditMessFoodingDebitedModal;
