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
import { workCenterApi } from './productionApi';
import { RATE_BASES, money, rateTotal } from './productionHelpers';
import { Field, readDropdownVal } from './ProductionFormParts';

export const rateSchema = z.object({
  valid_from: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Give the date the rate starts.'),
  rate_basis: z.string().default('PER_HOUR'),
  labour_rate: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null || v === '' ? '0' : String(v))),
  machine_rate: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null || v === '' ? '0' : String(v))),
  overhead_rate: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null || v === '' ? '0' : String(v))),
  remarks: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
});

const EMPTY = {
  valid_from: '',
  rate_basis: 'PER_HOUR',
  labour_rate: '0',
  machine_rate: '0',
  overhead_rate: '0',
  remarks: '',
};

/** Add a rate (from a date) or correct an existing one. */
const RateModal = ({ show = false, onHide = () => {}, workCenterId, rate, onSaved }) => {
  const form = useForm({
    resolver: zodResolver(rateSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });
  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const watched = useWatch({ control }) || EMPTY;

  useEffect(() => {
    if (!show) return;
    reset(
      rate
        ? Object.fromEntries(
            Object.keys(EMPTY).map((k) => [k, String(rate[k] ?? '')])
          )
        : { ...EMPTY, valid_from: new Date().toISOString().slice(0, 10) }
    );
  }, [show, rate, reset]);

  const handleValidSubmit = async (vals) => {
    try {
      const res = rate
        ? await workCenterApi.updateRate(workCenterId, rate.id, vals)
        : await workCenterApi.addRate(workCenterId, vals);
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Save failed', 'danger');
    }
  };

  const unit = watched.rate_basis === 'PER_UNIT' ? 'per unit' : 'per hour';
  const amount = (key, label) => (
    <Field label={`${label} (${unit})`} md={4}>
      <Controller
        control={control}
        name={key}
        render={({ field }) => (
          <Form.Control
            size="sm"
            type="number"
            min="0"
            step="0.001"
            value={field.value ?? ''}
            onChange={field.onChange}
          />
        )}
      />
    </Field>
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={rate ? 'Edit Rate' : 'New Rate'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={rate ? 'Save Changes' : 'Add Rate'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Field label="Valid From" required md={4} error={errors.valid_from?.message}>
          <RHFDatePicker control={control} name="valid_from" />
        </Field>
        <Field label="Charged" required md={4}>
          <Controller
            control={control}
            name="rate_basis"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={RATE_BASES}
                value={field.value || 'PER_HOUR'}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field label="Total" md={4}>
          <div className="form-control form-control-sm bg-light font-monospace">
            {money(rateTotal(watched))} {unit}
          </div>
        </Field>
        {amount('labour_rate', 'Labour')}
        {amount('machine_rate', 'Machine')}
        {amount('overhead_rate', 'Overhead')}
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
        <div className="text-muted fs-12">
          A rate applies from its date until the next rate starts. Per-hour rates are
          charged on setup + run hours; per-unit rates on the quantity produced.
        </div>
      </Row>
    </CrudModal>
  );
};

export default RateModal;
