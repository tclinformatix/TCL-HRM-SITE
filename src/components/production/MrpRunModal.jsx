'use client';

import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { mrpApi } from './productionApi';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const today = () => new Date().toISOString().slice(0, 10);

export const mrpRunSchema = z.object({
  as_of: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Run date is required.'),
  horizon_date: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
  warehouse: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
  include_reorder_level: z.boolean().default(false),
  remarks: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
});

const EMPTY = {
  as_of: '',
  horizon_date: '',
  warehouse: '',
  include_reorder_level: false,
  remarks: '',
};

/** Net open demand against stock and incoming supply; the run is saved with its shortage lines. */
const MrpRunModal = ({
  show = false,
  onHide = () => {},
  company = '',
  companyId = '',
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const resolvedCompanyId = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(mrpRunSchema),
    defaultValues: { ...EMPTY, as_of: today() },
    mode: 'onBlur',
  });
  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const asOf = useWatch({ control, name: 'as_of' }) || '';

  useEffect(() => {
    if (show) reset({ ...EMPTY, as_of: today() });
  }, [show, reset]);

  const { data: lookupRes } = useQuery({
    queryKey: ['prod-mrp-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => mrpApi.lookups(resolvedCompanyId),
  });

  const warehouses = lookupRes?.data?.warehouses || [];

  const handleValidSubmit = async (vals) => {
    const payload = { company: resolvedCompanyId, ...vals };
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = await mrpApi.run(payload);
      showToast(res?.message || 'MRP run complete', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'MRP run failed', 'danger');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Run MRP"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Run MRP"
      submitting={submitting || isSubmitting}
      guideId={guideId}
    >
      <Row className="g-3">
        <Section title="Planning Run" icon="solar:routing-2-broken" />
        <Field label="Run Date" required md={4} error={errors.as_of?.message}>
          <RHFDatePicker control={control} name="as_of" />
        </Field>
        <Field
          label="Horizon"
          md={4}
          hint="Demand dated after this is left out."
        >
          <RHFDatePicker control={control} name="horizon_date" min={asOf} />
        </Field>
        <Field
          label="Warehouse"
          md={4}
          hint="Empty plans the whole company."
        >
          <Controller
            control={control}
            name="warehouse"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={warehouses.map((w) => ({
                  value: String(w.id),
                  label: `${w.code} - ${w.name}`,
                }))}
                value={field.value || ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="All warehouses"
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field label="Remarks" md={8}>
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
        <Field label=" " md={4}>
          <Controller
            control={control}
            name="include_reorder_level"
            render={({ field }) => (
              <Form.Check
                type="switch"
                id="mrp-reorder"
                label="Top up to minimum stock levels"
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
              />
            )}
          />
        </Field>
      </Row>
      <div className="text-muted fs-12 mt-2">
        Demand: open sales order lines, components of open production orders and
        (optionally) minimum stock levels. Supply: stock available to promise, open
        production orders and open requisitions. Producible shortages are exploded
        through their BOM level by level.
      </div>
    </CrudModal>
  );
};

export default MrpRunModal;
