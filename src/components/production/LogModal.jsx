'use client';

import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { operationLogApi } from './productionApi';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  operation: '',
  log_date: '',
  labour_hours: '',
  machine_hours: '',
  output_quantity: '',
  remarks: '',
};

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v)));

export const logSchema = z
  .object({
    operation: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Choose the operation.'),
    log_date: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Date is required.'),
    labour_hours: optStr(),
    machine_hours: optStr(),
    output_quantity: optStr(),
    remarks: optStr(),
  })
  .superRefine((vals, ctx) => {
    const anyEntered = [
      vals.labour_hours,
      vals.machine_hours,
      vals.output_quantity,
    ].some((v) => Number(v) > 0);
    if (!anyEntered) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['labour_hours'],
        message: 'Enter hours or output.',
      });
    }
  });

/** Log hours and output on an operation; the ERP absorbs conversion at the work center's rate on the date. */
const LogModal = ({ show = false, onHide = () => {}, order, onSaved }) => {
  const form = useForm({
    resolver: zodResolver(logSchema),
    defaultValues: { ...EMPTY, log_date: today() },
    mode: 'onBlur',
  });
  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const selectedOp = useWatch({ control, name: 'operation' }) || '';

  useEffect(() => {
    if (show) {
      reset({
        ...EMPTY,
        log_date: today(),
        operation: order?.operations?.[0]?.id
          ? String(order.operations[0].id)
          : '',
      });
    }
  }, [show, order, reset]);

  const operation = order?.operations?.find(
    (o) => String(o.id) === String(selectedOp)
  );

  const handleValidSubmit = async (vals) => {
    try {
      const res = await operationLogApi.create({ order: order.id, ...vals });
      showToast(res?.message || 'Logged', 'success');
      onSaved?.(res?.data);
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Save failed', 'danger');
    }
  };

  const number = (key) => (
    <Controller
      control={control}
      name={key}
      render={({ field }) => (
        <Form.Control
          size="sm"
          type="number"
          min="0"
          step="0.01"
          value={field.value ?? ''}
          onChange={field.onChange}
        />
      )}
    />
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Log Operation — ${order?.order_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Post Log"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Section title="Operation Log" icon="solar:clock-circle-broken" />
        <Field
          label="Operation"
          required
          md={8}
          error={errors.operation?.message}
          hint={
            operation
              ? `${operation.work_center_name} · planned ${Number(operation.planned_hours)} h, logged ${Number(operation.actual_labour_hours)} h labour so far`
              : undefined
          }
        >
          <Controller
            control={control}
            name="operation"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={(order?.operations || []).map((o) => ({
                  value: String(o.id),
                  label: `${o.sequence} · ${o.name} @ ${o.work_center_name}`,
                }))}
                value={field.value || ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="Select operation"
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field label="Date" required md={4} error={errors.log_date?.message}>
          <RHFDatePicker control={control} name="log_date" max={today()} />
        </Field>
        <Field label="Labour Hours" md={4} error={errors.labour_hours?.message}>
          {number('labour_hours')}
        </Field>
        <Field label="Machine Hours" md={4}>
          {number('machine_hours')}
        </Field>
        <Field
          label={`Output (${order?.uom_symbol || ''})`}
          md={4}
          hint="Per-unit work centers charge on this."
        >
          {number('output_quantity')}
        </Field>
        <Field label="Remarks" md={12}>
          <Controller
            control={control}
            name="remarks"
            render={({ field }) => (
              <Form.Control
                size="sm"
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
      </Row>
      <div className="text-muted fs-12 mt-2">
        Per-hour rates charge labour on labour hours, machine on machine hours and
        overhead on machine hours (labour hours when no machine ran).
      </div>
    </CrudModal>
  );
};

export default LogModal;
